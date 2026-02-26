import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatIconModule } from '@angular/material/icon';
import {
  SEVERITIES, STATUSES, SEVERITY_CONFIG, STATUS_CONFIG,
  Severity, SortDirection, Status,
} from '../../../../core/models/incident.model';

/**
 * Presentational component — search box, severity/status dropdowns, sort toggle,
 * refresh button, and auto-refresh toggle.
 * Emits user intents as Output events — never touches services directly.
 */
@Component({
  selector: 'app-incident-filters',
  standalone: true,
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatIconModule,
  ],
  templateUrl: './incident-filters.component.html',
  styleUrl: './incident-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IncidentFiltersComponent {
  readonly severities = SEVERITIES;
  readonly severityConfig = SEVERITY_CONFIG;
  readonly statusConfig = STATUS_CONFIG;

  /** Statuses available in the dropdown (filtered by role). */
  @Input() visibleStatuses: readonly Status[] = STATUSES;
  @Input() searchTerm = '';
  @Input() severityFilter: Severity | null = null;
  @Input() statusFilter: Status | null = null;
  @Input() sortDirection: SortDirection = 'desc';
  @Input() autoRefreshPaused = false;
  @Input() loading = false;

  /** Emits the current search string on every keystroke. */
  @Output() searchChange = new EventEmitter<string>();
  /** Emits the selected severity or null (all). */
  @Output() severityChange = new EventEmitter<Severity | null>();
  /** Emits the selected status or null (all). */
  @Output() statusChange = new EventEmitter<Status | null>();
  /** Emits the new sort direction. */
  @Output() sortChange = new EventEmitter<SortDirection>();
  /** Emits when the refresh button is clicked. */
  @Output() refreshClick = new EventEmitter<void>();
  /** Emits when the auto-refresh toggle is clicked. */
  @Output() toggleAutoRefresh = new EventEmitter<void>();

  /**
   * Extracts the input value from a native input event and emits it.
   * @param event - The native DOM input event.
   */
  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchChange.emit(value);
  }

  /**
   * Emits the selected severity filter value.
   * @param value - Selected severity or null for "all".
   */
  onSeverityChange(value: Severity | null): void {
    this.severityChange.emit(value);
  }

  /**
   * Emits the selected status filter value.
   * @param value - Selected status or null for "all".
   */
  onStatusChange(value: Status | null): void {
    this.statusChange.emit(value);
  }

  /** Flips the sort direction and emits the new value. */
  onSortToggle(): void {
    this.sortChange.emit(this.sortDirection === 'desc' ? 'asc' : 'desc');
  }
}
