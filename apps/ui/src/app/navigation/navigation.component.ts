import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { IsActiveMatchOptions, NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';
import { filter, map } from 'rxjs';
import { AddReadingMenuComponent } from '../shared/add-reading/add-reading-menu.component';
import { IconComponent, IconName } from '../shared/icon/icon.component';

interface NavigationItem { path: string; label: string; shortLabel?: string; icon: IconName; }

/** Sidebar on wide screens, labelled bottom bar with a central add button below `lg`. */
@Component({
    selector: 'app-navigation',
    imports: [RouterLink, RouterLinkActive, IconComponent, AddReadingMenuComponent],
    templateUrl: './navigation.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavigationComponent {
  private readonly router = inject(Router);

  protected readonly items: NavigationItem[] = [
    { path: '/', label: 'Overview', icon: 'home' },
    { path: '/weight', label: 'Weight', icon: 'scale' },
    { path: '/blood-pressure', label: 'Blood pressure', shortLabel: 'Pressure', icon: 'heart' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
  ];
  /** Overview is active only at `/` itself, whatever the query string. */
  protected readonly exactPath: IsActiveMatchOptions =
    { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };
  protected readonly user = toSignal(inject(AuthService).user$);

  private readonly url = toSignal(
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(e => e.urlAfterRedirects)),
    { initialValue: this.router.url });

  /** On the page of one kind of reading, the add button opens its form; elsewhere it opens the list. */
  protected readonly addLink = computed(() => {
    const page = ['/weight', '/blood-pressure'].find(path => this.url().startsWith(path));
    return page ? `${page}/add` : null;
  });
}
