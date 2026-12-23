import { ChangeDetectionStrategy, Component, DOCUMENT, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '@auth0/auth0-angular';
import { config } from '../../environments/environment';
import { IconComponent } from '../shared/icon/icon.component';
import { WeightUnits } from '../weight/weight-convertor.model';
import { WeightUnitsStore } from './weight-units.store';

@Component({
    selector: 'app-settings',
    imports: [IconComponent],
    templateUrl: './settings.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsComponent {
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  private readonly store = inject(WeightUnitsStore);

  protected readonly user = toSignal(this.auth.user$);
  protected readonly units = this.store.units;
  protected readonly unitOptions: { value: WeightUnits; label: string }[] = [
    { value: 'kg', label: 'Kilograms (kg)' },
    { value: 'lb', label: 'Pounds (lb)' },
  ];
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly appVersion = config.appVersion;

  constructor() {
    this.store.load().subscribe({
      error: () => this.error.set('Your settings could not be loaded. Check your connection and reload the page.')
    });
  }

  protected updateUnits(units: WeightUnits): void {
    if (units === this.units()) {
      return;
    }
    this.error.set('');
    this.saving.set(true);
    this.store.update(units).subscribe({
      next: () => this.saving.set(false),
      error: () => {
        this.saving.set(false);
        this.error.set('Your units were not changed. Check your connection and try again.');
      }
    });
  }

  protected logout(): void {
    this.auth.logout({ logoutParams: { returnTo: this.document.location.origin } });
  }
}
