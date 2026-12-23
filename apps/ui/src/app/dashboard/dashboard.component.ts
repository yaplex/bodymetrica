import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BloodPressureTrendComponent } from '../blood-pressure/blood-pressure-trend.component';
import { BloodPressureStore } from '../blood-pressure/blood-pressure.store';
import { AddReadingMenuComponent } from '../shared/add-reading/add-reading-menu.component';
import { EmptyStateComponent } from '../shared/feedback/empty-state.component';
import { ListStatusComponent } from '../shared/feedback/list-status.component';
import { IconComponent } from '../shared/icon/icon.component';
import { formatDay } from '../shared/reading-dates';
import { WeightTrendComponent } from '../weight/weight-trend.component';
import { WeightStore } from '../weight/weight.store';

const LATEST = 3;

@Component({
    selector: 'app-dashboard',
    imports: [DatePipe, DecimalPipe, RouterLink, IconComponent, ListStatusComponent, EmptyStateComponent,
        WeightTrendComponent, BloodPressureTrendComponent, AddReadingMenuComponent],
    templateUrl: './dashboard.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {
  protected readonly weight = inject(WeightStore);
  protected readonly bloodPressure = inject(BloodPressureStore);
  protected readonly latestWeights = computed(() => this.weight.readings().slice(0, LATEST));
  protected readonly latestPressures = computed(() => this.bloodPressure.readings().slice(0, LATEST));
  protected readonly today = new Date();
  protected readonly formatDay = formatDay;

  constructor() {
    this.weight.load();
    this.bloodPressure.load();
  }
}
