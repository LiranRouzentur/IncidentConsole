import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StabilityStatus } from '../../models/console-view-model';

/** Maps each stability status to its display label and Material icon. */
const STABILITY_CONFIG: Record<StabilityStatus, { label: string; icon: string }> = {
  green: { label: 'Stable', icon: 'check_circle' },
  yellow: { label: 'Degraded', icon: 'warning' },
  red: { label: 'Unstable', icon: 'error' },
};

/**
 * Presentational component — displays a colored badge reflecting system stability.
 * Green = 3 consecutive successes, Red = 2 consecutive failures, Yellow = otherwise.
 */
@Component({
  selector: 'app-stability-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stability-badge.component.html',
  styleUrl: './stability-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StabilityBadgeComponent {
  /** Current stability status from the facade. */
  @Input() stability: StabilityStatus = 'yellow';

  /** Returns the label and icon for the current stability status. */
  get config(): { label: string; icon: string } {
    return STABILITY_CONFIG[this.stability];
  }
}
