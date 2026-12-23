import { ChangeDetectionStrategy, Component, computed, DOCUMENT, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '@auth0/auth0-angular';

/**
 * Where the Auth0 SDK sends a failed login (`errorPath`). Its route must stay without the auth guard:
 * the guard would start the login again, and a login that Auth0 denies would then loop forever.
 */
@Component({
    selector: 'app-login-error',
    templateUrl: './login-error.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginErrorComponent {
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  private readonly error = toSignal(this.auth.error$);

  /** A denied login carries a message written for the user in an Auth0 Action; other errors are technical. */
  protected readonly message = computed(() => {
    const error = this.error();
    return error && 'error' in error && error.error === 'access_denied' && error.message
      ? error.message
      : 'Something went wrong while signing you in. Please try again.';
  });

  protected tryAgain(): void {
    this.auth.loginWithRedirect();
  }

  /** Ends the Auth0 session, which would otherwise sign the same account in again. */
  protected useAnotherAccount(): void {
    this.auth.logout({ logoutParams: { returnTo: this.document.location.origin } });
  }
}
