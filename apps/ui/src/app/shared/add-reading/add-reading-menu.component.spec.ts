import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AddReadingMenuComponent } from './add-reading-menu.component';

@Component({ changeDetection: ChangeDetectionStrategy.Eager, template: '' })
class EmptyPageComponent {}

describe('AddReadingMenuComponent', () => {
  let fixture: ComponentFixture<AddReadingMenuComponent>;
  let dialog: HTMLDialogElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AddReadingMenuComponent],
      providers: [provideRouter([{ path: '**', component: EmptyPageComponent }])]
    });
    fixture = TestBed.createComponent(AddReadingMenuComponent);
    fixture.detectChanges();
    dialog = fixture.nativeElement.querySelector('dialog');
    fixture.componentInstance.open(document.body);
  });

  it('lists the types by name only', () => {
    expect(dialog.open).toBe(true);
    expect(Array.from(dialog.querySelectorAll('li'), li => li.textContent!.trim())).toEqual(['Weight', 'Blood pressure']);
  });

  it('opens the form of the picked type and closes', async () => {
    dialog.querySelectorAll('a')[1].click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/blood-pressure/add');
    expect(dialog.open).toBe(false);
  });

  it('closes on a click outside', () => {
    dialog.click();
    expect(dialog.open).toBe(false);
  });
});
