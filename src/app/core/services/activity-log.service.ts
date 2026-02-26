import { Injectable } from '@angular/core';
import { Observable, Subject, scan, startWith, shareReplay } from 'rxjs';
import { LogLevel, LogMessage } from '../models/log.model';

/**
 * Collects runtime log entries and exposes them as a reactive stream.
 * Used by the activity log panel to show fetch lifecycle, gating, and stability events.
 */
@Injectable({ providedIn: 'root' })
export class ActivityLogService {
  private readonly logSubject = new Subject<LogMessage>();
  private requestCounter = 0;

  /** Accumulated log entries (max 200, oldest trimmed). Shared across subscribers. */
  readonly logs$: Observable<LogMessage[]> = this.logSubject.pipe(
    scan((acc: LogMessage[], entry: LogMessage) => {
      const updated = [...acc, entry];
      return updated.length > 200 ? updated.slice(updated.length - 200) : updated;
    }, []),
    startWith([] as LogMessage[]),
    shareReplay(1),
  );

  /**
   * Push a log entry into the stream.
   * @param tag - Short category (e.g. 'Data', 'Rx', 'Gate').
   * @param message - Human-readable description.
   * @param level - Severity level, defaults to 'info'.
   */
  log(tag: string, message: string, level: LogLevel = 'info'): void {
    this.logSubject.next({ timestamp: new Date(), tag, message, level });
  }

  /**
   * Returns a sequential request ID (e.g. 'REQ-001').
   * Used to correlate start/complete/cancel log entries for the same fetch.
   */
  generateRequestId(): string {
    this.requestCounter++;
    return `REQ-${String(this.requestCounter).padStart(3, '0')}`;
  }
}
