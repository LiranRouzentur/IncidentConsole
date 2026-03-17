import { inject, Injectable, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  combineLatest,
  EMPTY,
  interval,
  merge,
  Observable,
  Subject,
  Subscription,
} from 'rxjs';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  finalize,
  map,
  scan,
  shareReplay,
  startWith,
  switchMap,
  tap,
  withLatestFrom,
} from 'rxjs/operators';
import { Incident, IncidentQueryParams, SEVERITIES, Severity, SortDirection, STATUSES, Status } from '../../../core/models/incident.model';
import { MockApiService } from '../../../core/services/mock-api.service';
import { UserService } from '../../../core/services/user.service';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ConsoleViewModel, IncidentCounts, StabilityStatus } from '../models/console-view-model';

/** Identifies what triggered a fetch — used for logging only. */
type TriggerSource = 'INIT' | 'SEARCH_CHANGE' | 'FILTER_CHANGE' | 'SORT_CHANGE' | 'MANUAL_REFRESH' | 'AUTO_REFRESH' | 'ROLE_CHANGE';

/** Internal shape of the API response accumulated by scan. */
interface ApiResponse {
  incidents: Incident[];
  error: string | null;
}

/**
 * Facade service for the console page.
 *
 * Owns all reactive state: intent subjects, derived streams, and the final `vm$`.
 * Components call intent methods (setSearch, refresh, etc.) and bind to `vm$ | async`.
 * Provided at the component level (not root) — created/destroyed with ConsolePageComponent.
 */
@Injectable()
export class ConsoleFacadeService implements OnDestroy {
  private readonly userService = inject(UserService);

  // === Intent Subjects — fed by component intent methods ===
  private readonly searchTerm$ = new BehaviorSubject<string>('');
  private readonly severityFilter$ = new BehaviorSubject<Severity | null>(null);
  private readonly statusFilter$ = new BehaviorSubject<Status | null>(null);
  private readonly sortDirection$ = new BehaviorSubject<SortDirection>('desc');
  private readonly refresh$ = new Subject<void>();
  private readonly autoRefreshPaused$ = new BehaviorSubject<boolean>(false);

  // === Internal State ===
  /** Manual flag — see README tradeoffs section for why this isn't derived. */
  private readonly inFlight$ = new BehaviorSubject<boolean>(false);
  /** Emits after each completed request (success or failure). Feeds the stability stream. */
  private readonly requestOutcome$ = new Subject<'success' | 'failure'>();
  private readonly subscription = new Subscription();

  private lastTriggerSource: TriggerSource = 'INIT';
  private currentRequestId = '';

  // === Derived Streams ===

  /** Search term debounced 300ms so rapid typing only triggers one fetch. */
  private readonly debouncedSearch$: Observable<string> = this.searchTerm$.pipe(
    debounceTime(300),
    distinctUntilChanged(),
  );

  /** Combined query params — emits whenever any filter/search/sort changes. */
  private readonly params$: Observable<IncidentQueryParams> = combineLatest([
    this.debouncedSearch$,
    this.severityFilter$,
    this.statusFilter$,
    this.sortDirection$,
  ]).pipe(
    map(([searchTerm, severity, status, sortDirection]) => ({
      searchTerm,
      severity,
      status,
      sortDirection,
    })),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  /** Emits every 15s when auto-refresh is active. switchMap to EMPTY when paused. */
  private readonly autoRefreshTick$: Observable<number> = this.autoRefreshPaused$.pipe(
    switchMap(paused => (paused ? EMPTY : interval(15_000))),
  );

  /** Manual refresh clicks, filtered out when a request is already in-flight. */
  private readonly manualRefreshGated$ = this.refresh$.pipe(
    withLatestFrom(this.inFlight$),
    tap(([, inFlight]) => {
      if (inFlight) {
        this.logService.log('Gate', `Manual refresh ignored — in-flight (${this.currentRequestId})`, 'warning');
      }
    }),
    filter(([, inFlight]) => !inFlight),
    map(() => {
      this.lastTriggerSource = 'MANUAL_REFRESH';
      return 'refresh' as const;
    }),
  );

  /** Auto-refresh ticks, filtered out when a request is already in-flight. */
  private readonly autoRefreshGated$ = this.autoRefreshTick$.pipe(
    tap(() => { this.lastTriggerSource = 'AUTO_REFRESH'; }),
    withLatestFrom(this.inFlight$),
    tap(([, inFlight]) => {
      if (inFlight) {
        this.logService.log('Gate', `Auto-refresh ignored — in-flight (${this.currentRequestId})`, 'warning');
      } else {
        this.logService.log('Timer', 'Auto-refresh tick → fetch', 'info');
      }
    }),
    filter(([, inFlight]) => !inFlight),
    map(() => 'refresh' as const),
  );

  /** Merged manual + auto refresh triggers (both gated by inFlight). */
  private readonly refreshTrigger$: Observable<'refresh'> = merge(
    this.manualRefreshGated$,
    this.autoRefreshGated$,
  );

  /** Re-fetches when the user role changes (skips the initial emission). */
  private readonly roleChangeTrigger$ = this.userService.currentUser$.pipe(
    distinctUntilChanged((a, b) => a.role === b.role),
    filter((_, index) => index > 0),
    tap(user => {
      this.lastTriggerSource = 'ROLE_CHANGE';
      this.logService.log('Rx', `Role changed → ${user.role}`, 'info');
    }),
    map(() => 'refresh' as const),
  );

  /**
   * Unified trigger stream — merges param changes, refresh, and role changes.
   * Each emission causes a new API call via switchMap (cancels any in-flight request).
   */
  private readonly fetchTrigger$: Observable<'params' | 'refresh'> = merge(
    this.params$.pipe(map(() => 'params' as const)),
    this.refreshTrigger$,
    this.roleChangeTrigger$,
  );

  /**
   * Core API stream.
   * - switchMap cancels stale requests (latest wins).
   * - inFlight$ is set inside the switchMap projection to avoid a race with finalize.
   * - scan preserves the previous incident list on error.
   * - shareReplay(1) so derived indicators don't trigger extra API calls.
   */
  private readonly apiResponse$: Observable<ApiResponse> = this.fetchTrigger$.pipe(
    withLatestFrom(this.params$),
    switchMap(([, params]) => {
      const reqId = this.logService.generateRequestId();
      this.currentRequestId = reqId;
      let completed = false;
      const startTime = Date.now();
      const source = this.lastTriggerSource;
      this.lastTriggerSource = 'INIT';

      this.logService.log('Data', `Fetch ${reqId} started — trigger: ${source}`, 'info');
      this.inFlight$.next(true);

      return this.api.getIncidents(params).pipe(
        map((incidents): { incidents: Incident[] | null; error: string | null } => {
          completed = true;
          const elapsed = Date.now() - startTime;
          this.logService.log('Data', `Fetch ${reqId} OK — ${elapsed}ms`, 'success');
          this.requestOutcome$.next('success');
          return { incidents, error: null} ;
        }),
        catchError((err: Error) => {
          completed = true;
          const elapsed = Date.now() - startTime;
          this.logService.log('Data', `Fetch ${reqId} FAIL — ${err.message}, ${elapsed}ms`, 'error');
          this.requestOutcome$.next('failure');
          return [{ incidents: null as Incident[] | null, error: err.message }];
        }),
        finalize(() => {
          if (!completed) {
            this.logService.log('Rx', `${reqId} canceled — superseded by newer query`, 'warning');
          } else {
            this.inFlight$.next(false);
          }
        }),
      );
    }),
    scan(
      (prev: ApiResponse, curr) => ({
        incidents: curr.incidents ?? prev.incidents,
        error: curr.error,
      }),
      { incidents: [] as Incident[], error: null },
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  /**
   * Stability badge stream.
   * Keeps a sliding window of last 3 outcomes.
   * Green = 3 consecutive successes, Red = 2 consecutive failures, Yellow = everything else.
   */
  private readonly stability$: Observable<StabilityStatus> = this.requestOutcome$.pipe(
    scan(
      (history, outcome) => [...history.slice(-2), outcome],
      [] as Array<'success' | 'failure'>,
    ),
    map((history): { history: Array<'success' | 'failure'>; badge: StabilityStatus } => {
      let badge: StabilityStatus;
      if (history.length >= 3 && history.slice(-3).every(o => o === 'success')) {
        badge = 'green';
      } else if (history.length >= 2 && history.slice(-2).every(o => o === 'failure')) {
        badge = 'red';
      } else {
        badge = 'yellow';
      }
      return { history, badge };
    }),
    startWith({ history: [] as Array<'success' | 'failure'>, badge: 'yellow' as StabilityStatus }),
    distinctUntilChanged((a, b) => a.badge === b.badge),
    tap(({ history, badge }) => {
      const windowStr = history.map(o => o === 'success' ? 'S' : 'F').join(',');
      this.logService.log('Stability', `[${windowStr}] → ${badge.toUpperCase()}`, badge === 'green' ? 'success' : badge === 'red' ? 'error' : 'warning');
    }),
    map(({ badge }) => badge),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  /** API response filtered by role — analysts can't see closed incidents. */
  private readonly roleFilteredResponse$: Observable<ApiResponse> = combineLatest([
    this.apiResponse$,
    this.userService.currentUser$,
  ]).pipe(
    map(([response, user]) => {
      if (user.role === 'admin') {
        return response;
      }
      return {
        ...response,
        incidents: response.incidents.filter(i => i.status !== 'closed'),
      };
    }),
    tap(response => {
      if (!response.error) {
        this.logService.log('Data', `Displaying ${response.incidents.length} items`, 'info');
      }
    }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  /** Incident counts by status and severity. Derived from the shared response — no extra API calls. */
  private readonly derivedIndicators$: Observable<IncidentCounts> = this.roleFilteredResponse$.pipe(
    map(r => ({
      byStatus: Object.fromEntries(
        STATUSES.map(s => [s, r.incidents.filter(i => i.status === s).length])
      ) as Record<Status, number>,
      bySeverity: Object.fromEntries(
        SEVERITIES.map(s => [s, r.incidents.filter(i => i.severity === s).length])
      ) as Record<Severity, number>,
    })),
    tap(c => {
      this.logService.log('Derived', `open: ${c.byStatus.open}, high: ${c.bySeverity.high}`, 'info');
    }),
  );

  /** The single view model consumed by the console page template via `vm$ | async`. */
  readonly vm$: Observable<ConsoleViewModel> = combineLatest([
    this.roleFilteredResponse$,
    this.inFlight$,
    this.stability$,
    this.derivedIndicators$,
    this.userService.currentUser$,
    this.autoRefreshPaused$,
    this.searchTerm$,
    this.severityFilter$,
    this.statusFilter$,
    this.sortDirection$,
  ]).pipe(
    map(([response, loading, stability, counts, user, autoRefreshPaused, search, severity, status, sort]) => ({
      incidents: response.incidents,
      error: response.error,
      loading,
      stability,
      counts,
      visibleStatuses: user.role === 'admin' ? STATUSES : STATUSES.filter(s => s !== 'closed'),
      autoRefreshPaused,
      searchTerm: search,
      severityFilter: severity,
      statusFilter: status,
      sortDirection: sort,
    })),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor(
    private readonly api: MockApiService,
    private readonly logService: ActivityLogService,
  ) {
    // Keep apiResponse$ and stability$ hot so data flows even before the template subscribes.
    this.subscription.add(this.apiResponse$.subscribe());
    this.subscription.add(this.stability$.subscribe());
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  // === Intent Methods — called by components ===

  /**
   * Updates the search term. Debounced 300ms before triggering a fetch.
   * @param term - The search string entered by the user.
   */
  setSearch(term: string): void {
    this.logService.log('Rx', `Search → "${term}"`, 'info');
    this.lastTriggerSource = 'SEARCH_CHANGE';
    this.searchTerm$.next(term);
  }

  /**
   * Updates severity and/or status filters. Only provided keys are changed.
   * @param filters - Object with optional severity and status values (null = show all).
   */
  setFilters(filters: { severity?: Severity | null; status?: Status | null }): void {
    if (filters.severity !== undefined) {
      this.logService.log('Rx', `Filter severity → ${filters.severity ?? 'all'}`, 'info');
      this.lastTriggerSource = 'FILTER_CHANGE';
      this.severityFilter$.next(filters.severity);
    }
    if (filters.status !== undefined) {
      this.logService.log('Rx', `Filter status → ${filters.status ?? 'all'}`, 'info');
      this.lastTriggerSource = 'FILTER_CHANGE';
      this.statusFilter$.next(filters.status);
    }
  }

  /**
   * Updates the sort direction.
   * @param direction - 'asc' or 'desc'.
   */
  setSort(direction: SortDirection): void {
    this.logService.log('Rx', `Sort → ${direction}`, 'info');
    this.lastTriggerSource = 'SORT_CHANGE';
    this.sortDirection$.next(direction);
  }

  /** Triggers a manual refresh. Ignored if a request is already in-flight. */
  refresh(): void {
    this.logService.log('UI', 'Manual refresh', 'info');
    this.lastTriggerSource = 'MANUAL_REFRESH';
    this.refresh$.next();
  }

  /** Toggles auto-refresh on/off. When paused, the 15s interval is torn down immediately. */
  toggleAutoRefresh(): void {
    const newPaused = !this.autoRefreshPaused$.value;
    this.logService.log('UI', `Auto-refresh ${newPaused ? 'paused' : 'resumed'}`, 'info');
    this.autoRefreshPaused$.next(newPaused);
  }
}
