import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';
import { of } from 'rxjs';
import { routes } from '../app.routes';
import { NavigationComponent } from './navigation.component';

@Component({ changeDetection: ChangeDetectionStrategy.Eager, template: '' })
class EmptyPageComponent {}

describe('NavigationComponent', () => {
  // The real paths and redirects, without the guards and pages behind them.
  const paths = routes.map(route => route.redirectTo !== undefined ? route
    : { path: route.path, pathMatch: route.pathMatch, component: EmptyPageComponent, children: route.children?.map(c => ({ path: c.path, component: EmptyPageComponent })) });

  async function currentPageAt(url: string): Promise<{ url: string; current: string[] }> {
    TestBed.configureTestingModule({
      imports: [NavigationComponent],
      providers: [provideRouter(paths), { provide: AuthService, useValue: { user$: of(null) } }]
    });
    const fixture = TestBed.createComponent(NavigationComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl(url);
    await fixture.whenStable();
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('aside [aria-current=page]') as NodeListOf<HTMLElement>;
    return { url: router.url, current: Array.from(links, link => link.textContent!.trim()) };
  }

  it('shows Overview at /', async () => {
    expect(await currentPageAt('/')).toEqual({ url: '/', current: ['Overview'] });
  });

  it('highlights Overview when the address has a query string', async () => {
    expect((await currentPageAt('/?utm_source=site')).current).toEqual(['Overview']);
  });

  it('highlights only Weight on the weight pages', async () => {
    expect((await currentPageAt('/weight/add')).current).toEqual(['Weight']);
  });

  it('sends the old /dashboard address to /', async () => {
    expect((await currentPageAt('/dashboard')).url).toBe('/');
  });
});
