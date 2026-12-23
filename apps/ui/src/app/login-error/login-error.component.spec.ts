import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '@auth0/auth0-angular';
import { EMPTY, Observable, of } from 'rxjs';
import { config } from '../../environments/environment';
import { routes } from '../app.routes';

describe('LoginErrorComponent', () => {
  async function openErrorPage(error$: Observable<Error>) {
    const auth = { error$, isAuthenticated$: of(false), loginWithRedirect: vi.fn(() => of(undefined)), logout: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({ providers: [provideRouter(routes), { provide: AuthService, useValue: auth }] });
    const harness = await RouterTestingHarness.create(config.errorPath);
    return { auth, page: harness.routeNativeElement! };
  }

  it('shows why the login was denied, without starting another login', async () => {
    const denied = Object.assign(new Error('Please verify your email before logging in.'), { error: 'access_denied' });
    const { auth, page } = await openErrorPage(of(denied));
    expect(page.textContent).toContain('Please verify your email before logging in.');
    expect(auth.loginWithRedirect).not.toHaveBeenCalled();
  });

  it('hides technical errors', async () => {
    const { page } = await openErrorPage(of(new Error('Invalid state')));
    expect(page.textContent).not.toContain('Invalid state');
    expect(page.textContent).toContain('Something went wrong');
  });

  it('shows a general message after a page reload', async () => {
    expect((await openErrorPage(EMPTY)).page.textContent).toContain('Something went wrong');
  });

  it('can retry or switch account', async () => {
    const { auth, page } = await openErrorPage(EMPTY);
    const [retry, switchAccount] = Array.from(page.querySelectorAll('button'));
    retry.click();
    expect(auth.loginWithRedirect).toHaveBeenCalledOnce();
    switchAccount.click();
    expect(auth.logout).toHaveBeenCalledOnce();
  });
});
