import { ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogMessage } from '../../../../core/models/log.model';

/**
 * Presentational component — displays a scrollable list of runtime log entries.
 * Auto-scrolls to the bottom when new entries arrive.
 */
@Component({
  selector: 'app-activity-log-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-log-panel.component.html',
  styleUrls: ['./activity-log-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityLogPanelComponent implements AfterViewChecked {
  /** Log entries to display. Passed in from the parent. */
  @Input() logs: LogMessage[] = [];
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;

  collapsed = false;
  private previousLogCount = 0;

  /** Auto-scrolls to the bottom when new log entries are added. */
  ngAfterViewChecked(): void {
    if (this.logs.length !== this.previousLogCount && this.scrollContainer) {
      this.previousLogCount = this.logs.length;
      const el = this.scrollContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  /** Toggles the panel between collapsed and expanded. */
  toggle(): void {
    this.collapsed = !this.collapsed;
  }

  /**
   * Formats a Date to HH:MM:SS for display.
   * @param date - The timestamp to format.
   * @returns Formatted time string.
   */
  formatTime(date: Date): string {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
}
