import { Pipe, PipeTransform } from '@angular/core';
import { SEVERITIES, Severity } from '../../../core/models/incident.model';

/** Pre-built map from severity value to its CSS class name. */
const SEVERITY_CLASS_MAP: Record<Severity, string> = Object.fromEntries(
  SEVERITIES.map(s => [s, `severity-${s}`])
) as Record<Severity, string>;

/**
 * Maps a severity value to its CSS class (e.g. 'high' → 'severity-high').
 * Keeps severity styling logic out of templates.
 */
@Pipe({ name: 'severityClass', standalone: true })
export class SeverityClassPipe implements PipeTransform {
  /**
   * @param severity - Incident severity level.
   * @returns CSS class string for the severity.
   */
  transform(severity: Severity): string {
    return SEVERITY_CLASS_MAP[severity];
  }
}
