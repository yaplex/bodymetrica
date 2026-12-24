import { TestBed } from '@angular/core/testing';
import { AddReadingDialogComponent } from './add-reading-dialog.component';

describe('AddReadingDialogComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('follows the area above the on-screen keyboard, except while zoomed in', () => {
    const viewport = Object.assign(new EventTarget(), { offsetTop: 0, height: 800, scale: 1 });
    vi.stubGlobal('visualViewport', viewport);
    const fixture = TestBed.createComponent(AddReadingDialogComponent);
    fixture.componentRef.setInput('heading', 'Add weight');
    fixture.detectChanges();
    const style = (fixture.nativeElement.querySelector('dialog') as HTMLDialogElement).style;
    expect(style.getPropertyValue('--visible-height')).toBe('800px');

    Object.assign(viewport, { offsetTop: 120, height: 420 });
    viewport.dispatchEvent(new Event('resize'));
    fixture.detectChanges();
    expect(style.getPropertyValue('--visible-top')).toBe('120px');
    expect(style.getPropertyValue('--visible-height')).toBe('420px');

    viewport.scale = 2;
    viewport.dispatchEvent(new Event('resize'));
    fixture.detectChanges();
    expect(style.getPropertyValue('--visible-height')).toBe('');
  });
});
