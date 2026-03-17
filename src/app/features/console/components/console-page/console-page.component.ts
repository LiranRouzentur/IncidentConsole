import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { Severity, SortDirection, Status } from '../../../../core/models/incident.model';
import { LogMessage } from '../../../../core/models/log.model';
import { ActivityLogService } from '../../../../core/services/activity-log.service';
import { ConsoleViewModel } from '../../models/console-view-model';
import { ConsoleFacadeService } from '../../services/console-facade.service';
import { IncidentFiltersComponent } from '../incident-filters/incident-filters.component';
import { IncidentListComponent } from '../incident-list/incident-list.component';
import { DerivedIndicatorsComponent } from '../derived-indicators/derived-indicators.component';
import { StabilityBadgeComponent } from '../stability-badge/stability-badge.component';
import { RoleToggleComponent } from '../role-toggle/role-toggle.component';
import { ActivityLogPanelComponent } from '../activity-log-panel/activity-log-panel.component';

/**
 * Smart container for the /console page.
 * Wires the ConsoleFacadeService to presentational children.
 * Provides ConsoleFacadeService at this component level (destroyed on navigate away).
 */
@Component({
  selector: 'app-console-page',
  standalone: true,
  imports: [
    CommonModule,
    MatProgressSpinnerModule,
    IncidentFiltersComponent,
    IncidentListComponent,
    DerivedIndicatorsComponent,
    StabilityBadgeComponent,
    RoleToggleComponent,
    ActivityLogPanelComponent,
  ],
  providers: [ConsoleFacadeService],
  templateUrl: './console-page.component.html',
  styleUrl: './console-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolePageComponent {
  /** The single view model stream bound in the template via `vm$ | async`. */
  readonly vm$: Observable<ConsoleViewModel>;
  /** Activity log entries for the log panel. */
  readonly logs$: Observable<LogMessage[]>;

  constructor(
    private readonly facade: ConsoleFacadeService,
    private readonly router: Router,
    private readonly logService: ActivityLogService,
  ) {
    this.vm$ = this.facade.vm$;
    this.logs$ = this.logService.logs$;
  }

  /** Forwards the search input value to the facade. */
  onSearchChange(term: string): void {
    this.facade.setSearch(term);
  }

  /** Forwards severity filter change to the facade. */
  onSeverityChange(severity: Severity | null): void {
    this.facade.setFilters({ severity });
  }

  /** Forwards status filter change to the facade. */
  onStatusChange(status: Status | null): void {
    this.facade.setFilters({ status });
  }

  /** Forwards sort direction change to the facade. */
  onSortChange(direction: SortDirection): void {
    this.facade.setSort(direction);
  }

  /** Triggers a manual data refresh via the facade. */
  onRefresh(): void {
    this.facade.refresh();
  }

  /** Toggles the auto-refresh timer on/off via the facade. */
  onToggleAutoRefresh(): void {
    this.facade.toggleAutoRefresh();
  }

  /**
   * Navigates to the incident detail page.
   * @param id - The incident ID to navigate to.
   */
  onIncidentClick(id: string): void {
    this.router.navigate(['/console', id]);
  }
}
