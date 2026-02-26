import { Incident, Severity, SortDirection, Status } from '../../../core/models/incident.model';

/** System stability badge color derived from recent request outcomes. */
export type StabilityStatus = 'green' | 'yellow' | 'red';

/** Incident counts broken down by status and severity. Derived from the shared response stream. */
export interface IncidentCounts {
  byStatus: Record<Status, number>;
  bySeverity: Record<Severity, number>;
}

/** Single observable view model for the console page. Consumed via `vm$ | async`. */
export interface ConsoleViewModel {
  incidents: Incident[];
  error: string | null;
  loading: boolean;
  stability: StabilityStatus;
  counts: IncidentCounts;
  /** Statuses the current role is allowed to see (analysts can't see 'closed'). */
  visibleStatuses: readonly Status[];
  autoRefreshPaused: boolean;
  searchTerm: string;
  severityFilter: Severity | null;
  statusFilter: Status | null;
  sortDirection: SortDirection;
}

/** Single observable view model for the incident detail page. */
export interface DetailViewModel {
  incident: Incident | null;
  error: string | null;
  loading: boolean;
}
