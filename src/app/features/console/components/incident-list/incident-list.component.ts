import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Incident } from '../../../../core/models/incident.model';
import { SeverityClassPipe } from '../../pipes/severity.pipe';

/**
 * Presentational component — renders the incident table with severity styling.
 * Shows a progress bar when loading. Emits row clicks as navigation intents.
 */
@Component({
  selector: 'app-incident-list',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    TitleCasePipe,
    MatTableModule,
    MatIconModule,
    MatProgressBarModule,
    SeverityClassPipe,
  ],
  templateUrl: './incident-list.component.html',
  styleUrl: './incident-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IncidentListComponent {
  /** The filtered and sorted incidents to display. */
  @Input() incidents: Incident[] = [];
  /** Whether a fetch is in progress (shows progress bar). */
  @Input() loading = false;

  /** Emits the incident ID when a row is clicked. */
  @Output() incidentClick = new EventEmitter<string>();

  /** Column keys for the Material table. */
  /** Column keys for the Material table. */
  readonly displayedColumns = ['severity', 'id', 'title', 'status', 'createdAt'];

  /** Track rows by incident ID so Angular reuses DOM nodes across data refreshes. */
  trackByIncidentId = (_index: number, item: Incident) => item.id;
}
