import { Routes } from '@angular/router';
import { authGuardFn } from '@auth0/auth0-angular';
import { DashboardComponent } from './dashboard/dashboard.component';
import { WeightLogComponent } from './weight/weight-log/weight-log.component';
import { SettingsComponent } from './settings/settings.component';
import { LoginErrorComponent } from './login-error/login-error.component';
import { BloodPressureLogComponent } from './blood-pressure/blood-pressure-log/blood-pressure-log.component';
import { AddNewWeightLogComponent } from './weight/add-new-weight-log/add-new-weight-log.component';
import { AddNewBloodPressureLogComponent } from './blood-pressure/add-new-blood-pressure-log/add-new-blood-pressure-log.component';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        component: DashboardComponent,
        canActivate: [authGuardFn],
    },
    {
        // The "add" routes render a dialog on top of their parent page.
        path: 'weight',
        component: WeightLogComponent,
        canActivate: [authGuardFn],
        children: [{ path: 'add', component: AddNewWeightLogComponent }]
    },
    {
        path: 'blood-pressure',
        component: BloodPressureLogComponent,
        canActivate: [authGuardFn],
        children: [{ path: 'add', component: AddNewBloodPressureLogComponent }]
    },
    {
        path: 'settings',
        component: SettingsComponent,
        canActivate: [authGuardFn],
    },
    // Public: `errorPath` in the environment files. A guard here would restart a denied login forever.
    { path: 'error', component: LoginErrorComponent },
    { path: '**', redirectTo: '' },
];
