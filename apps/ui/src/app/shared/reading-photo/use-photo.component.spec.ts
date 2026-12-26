import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { config } from 'src/environments/environment';
import { PhotoShrinker, UnreadablePhotoError } from './photo-shrinker.service';
import { PhotoReading, ReadingPhotoType } from './reading-photo.service';
import { UsePhotoComponent } from './use-photo.component';

describe('UsePhotoComponent', () => {
  const url = `${config.apiUri}/ReadingPhoto`;
  const nothing: PhotoReading = { systolic: null, diastolic: null, pulse: null, weight: null, weightUnit: null };
  const shrink = vi.fn();
  let fixture: ComponentFixture<UsePhotoComponent>;
  let page: HTMLElement;
  let http: HttpTestingController;
  let results: PhotoReading[];

  beforeEach(() => {
    shrink.mockReset().mockResolvedValue(new Blob(['small'], { type: 'image/jpeg' }));
    TestBed.configureTestingModule({
      imports: [UsePhotoComponent],
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting(), { provide: PhotoShrinker, useValue: { shrink } }]
    });
    http = TestBed.inject(HttpTestingController);
  });

  function create(type: ReadingPhotoType = 'BloodPressure'): void {
    fixture = TestBed.createComponent(UsePhotoComponent);
    fixture.componentRef.setInput('type', type);
    results = [];
    fixture.componentInstance.read.subscribe(result => results.push(result));
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  const camera = () => page.querySelector<HTMLInputElement>('input[capture=environment]')!;
  const gallery = () => page.querySelector<HTMLInputElement>('input[type=file]:not([capture])')!;
  const click = (label: string) => {
    [...page.querySelectorAll('button')].find(button => button.textContent!.trim() === label)!.click();
    fixture.detectChanges();
  };

  async function choosePhoto(input = gallery()): Promise<void> {
    Object.defineProperty(input, 'files', { configurable: true, value: [new File(['large'], 'IMG_1.jpg')] });
    input.dispatchEvent(new Event('change'));
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();
  }

  it.each([
    ['Take photo', camera, gallery],
    ['Choose photo', gallery, camera],
  ])('%s opens the right input right away, and the page says what happens with the photo', (label, wanted, other) => {
    create();
    const picker = vi.spyOn(wanted(), 'click').mockImplementation(() => undefined);
    const otherPicker = vi.spyOn(other(), 'click').mockImplementation(() => undefined);
    expect(page.textContent).toContain('AI service');
    expect(page.textContent).toContain('We keep photos');
    click(label);
    expect(picker).toHaveBeenCalledTimes(1);
    expect(otherPicker).not.toHaveBeenCalled();
  });

  it.each([['camera', camera], ['gallery', gallery]])('sends the smaller photo from the %s and returns the numbers', async (_, input) => {
    create();
    await choosePhoto(input());
    expect(page.textContent).toContain('Reading your photo');
    const request = http.expectOne({ method: 'POST', url });
    const body = request.request.body as FormData;
    expect(body.get('type')).toBe('BloodPressure');
    expect((body.get('photo') as File).size).toBe('small'.length);

    const result = { ...nothing, systolic: 120, diastolic: 80, pulse: 65 };
    request.flush(result);
    fixture.detectChanges();
    expect(results).toEqual([result]);
    expect(page.querySelector('[role=status]')!.textContent).toContain('Check the numbers');
  });

  it.each<[ReadingPhotoType, Partial<PhotoReading>, string]>([
    ['BloodPressure', { systolic: 120, diastolic: 80 }, "couldn't read: pulse"],
    ['BloodPressure', {}, "couldn't read the numbers"],
    ['Weight', {}, "couldn't read the numbers"],
    ['Weight', { weight: 65.1 }, "couldn't see kg or lb"],
  ])('says what is missing (%s, %o)', async (type, found, message) => {
    create(type);
    await choosePhoto();
    http.expectOne(url).flush({ ...nothing, ...found });
    fixture.detectChanges();
    expect(page.querySelector('[role=status]')!.textContent).toContain(message);
  });

  it.each([
    [429, { title: 'DailyPhotoLimit' }, 'all your photos for today'],
    [429, null, 'Wait a minute'],
    [503, null, "can't be read right now"],
  ])('explains a failure and allows another photo (%s, %o)', async (status, body, message) => {
    create();
    await choosePhoto();
    http.expectOne(url).flush(body, { status, statusText: 'Error' });
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')!.textContent).toContain(message);
    expect(page.textContent).toContain('Choose photo');
    expect(results).toEqual([]);
  });

  it('explains when the file is not a photo', async () => {
    shrink.mockRejectedValue(new UnreadablePhotoError());
    create();
    await choosePhoto();
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')!.textContent).toContain("can't be opened");
    http.expectNone(url);
  });

  it('can be cancelled', async () => {
    create();
    await choosePhoto();
    const request = http.expectOne(url);
    click('Cancel');
    expect(request.cancelled).toBe(true);
    expect(page.textContent).toContain('Choose photo');
  });
});
