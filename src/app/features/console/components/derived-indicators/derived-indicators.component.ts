import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import {
  SEVERITIES, STATUSES, Severity, Status,
  SEVERITY_CONFIG, STATUS_CONFIG,
} from '../../../../core/models/incident.model';
import { IncidentCounts } from '../../models/console-view-model';

/**
 * Presentational component — shows incident counts by status and severity.
 * Data is derived from the shared response stream (no extra API calls).
 */
@Component({
  selector: 'app-derived-indicators',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './derived-indicators.component.html',
  styleUrl: './derived-indicators.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DerivedIndicatorsComponent {
  readonly severities = SEVERITIES;
  readonly severityConfig = SEVERITY_CONFIG;
  readonly statusConfig = STATUS_CONFIG;

  /** Statuses visible to the current role (analysts don't see 'closed'). */
  @Input() visibleStatuses: readonly Status[] = STATUSES;

  /** Breakdown of incidents by status and severity. */
  @Input() counts: IncidentCounts = {
    byStatus: Object.fromEntries(STATUSES.map(s => [s, 0])) as Record<Status, number>,
    bySeverity: Object.fromEntries(SEVERITIES.map(s => [s, 0])) as Record<Severity, number>,
  };
}
