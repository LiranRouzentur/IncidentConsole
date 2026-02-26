/** Display config for a domain value (severity, status). Used by templates to bind icon, label, and color. */
export interface DomainValueConfig {
  label: string;
  icon: string;
  color: string;
}

// --- Severity ---

/** All valid severity levels. */
export const SEVERITIES = ['low', 'medium', 'high'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Display config per severity — label, Material icon name, and hex color. */
export const SEVERITY_CONFIG: Record<Severity, DomainValueConfig> = {
  low:    { label: 'Low',    icon: 'info_outline',  color: '#2e7d32' },
  medium: { label: 'Medium', icon: 'warning_amber', color: '#ef6c00' },
  high:   { label: 'High',   icon: 'warning',       color: '#c62828' },
};

// --- Status ---

/** All valid incident statuses. */
export const STATUSES = ['open', 'investigating', 'closed'] as const;
export type Status = (typeof STATUSES)[number];

/** Display config per status — label, Material icon name, and hex color. */
export const STATUS_CONFIG: Record<Status, DomainValueConfig> = {
  open:          { label: 'Open',          icon: 'error_outline',        color: '#1565c0' },
  investigating: { label: 'Investigating', icon: 'manage_search',        color: '#ef6c00' },
  closed:        { label: 'Closed',        icon: 'check_circle_outline', color: '#2e7d32' },
};

// --- Sort ---

/** Sort direction for the incident list. */
export type SortDirection = 'asc' | 'desc';

// --- Models ---

/** Core incident entity returned by the mock API. */
export interface Incident {
  id: string;
  title: string;
  severity: Severity;
  status: Status;
  createdAt: Date;
}

/** Parameters sent to the mock API when fetching incidents. */
export interface IncidentQueryParams {
  searchTerm: string;
  severity: Severity | null;
  status: Status | null;
  sortDirection: SortDirection;
}
