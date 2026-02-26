/** Severity level for activity log entries. */
export type LogLevel = 'info' | 'success' | 'error' | 'warning';

/** A single entry in the activity log panel. */
export interface LogMessage {
  timestamp: Date;
  /** Short category tag (e.g. 'Data', 'Rx', 'Gate'). */
  tag: string;
  message: string;
  level: LogLevel;
}
