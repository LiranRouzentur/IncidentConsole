# Reactive Incident Console

Angular 19 app demonstrating reactive data handling with RxJS Observables. Filterable, sortable incident list with auto-refresh, derived indicators, and a system stability badge.

```bash
npm install
ng serve
```

Opens at `http://localhost:4200` → redirects to `/console`.

## Architecture

Feature-based standalone Angular 19 — no NgModules, `OnPush` everywhere, `async` pipe for all bindings.

```
src/app/
├── core/
│   ├── models/          — Incident, User, Log
│   └── services/        — MockApiService, UserService, ActivityLogService
└── features/
    └── console/
        ├── services/    — ConsoleFacadeService, DetailFacadeService
        ├── models/      — View model interfaces
        ├── components/  — Smart + presentational components
        └── pipes/       — SeverityClassPipe
```

**Facade pattern** — Components never touch API services. Each feature exposes a facade (`vm$: Observable<ViewModel>` + intent methods). Components bind to `vm$ | async` and call intents like `setSearch`, `setFilters`, `setSort`, `refresh`, `toggleAutoRefresh`.

**Smart/Presentational split** — `ConsolePageComponent` and `IncidentDetailComponent` are smart containers. Filters, list, indicators, stability badge, and activity log are all presentational — inputs in, events out.

## Reactive Design

```
searchTerm$ (debounced 300ms) ──┐
severityFilter$ ────────────────┼──→ params$ (combineLatest) ──┐
statusFilter$ ──────────────────┤                              ├──→ fetchTrigger$ ──→ switchMap(API) ──→ apiResponse$
sortDirection$ ─────────────────┘                              │                                         │
                                                               │                                         ├──→ vm$
refresh$ ────────────┐                                         │                                         ├──→ openCount$
                     ├──→ refreshTrigger$ (gated by inFlight) ─┘                                         ├──→ highSeverityCount$
autoRefreshTick$ ────┘                                                                                   └──→ stability$
```

Key decisions:

1. **`switchMap` for API calls** — Parameter changes cancel in-flight requests. Latest wins, no stale overwrites.

2. **In-flight gating via `BehaviorSubject<boolean>`** — Refresh clicks and auto-refresh ticks are filtered when a request is already running. The flag is set *inside* the `switchMap` projection to avoid a race where `finalize` from a cancelled observable resets the flag before the new request sets it.

3. **`scan` for error retention** — On API error, the previous incident list is preserved while surfacing the error. On success, the list is replaced and the error is cleared.

4. **`shareReplay(1)` on `apiResponse$`** — Derived indicators subscribe to the same shared stream. Zero additional API calls for derived state.

5. **`scan` for stability tracking** — A sliding window of the last 3 outcomes determines badge color (green/yellow/red). Cancelled requests don't feed the outcome subject — only completed successes and caught errors do.

6. **Auto-refresh via `switchMap` to `interval`/`EMPTY`** — Toggle ON maps to `EMPTY` (no ticks), toggle OFF maps to `interval(15s)`. The `switchMap` tears down the interval immediately on toggle.

## Tradeoffs

**`inFlight$` as a manual state flag** — The PRD says "avoid manual state flags where streams can derive state." But in-flight gating creates a circular dependency: the refresh gate depends on in-flight status, which depends on the request stream, which is fed by the refresh gate. A `BehaviorSubject<boolean>` is the pragmatic solution, encapsulated inside the facade and never exposed raw.

**Redirects as side effects in the detail facade** — The detail facade handles not-found and access-denied redirects via `tap`. This keeps redirect orchestration out of components (components only emit intents), but places a side effect inside a stream operator. The tradeoff is documented and isolated.

**Role toggle in toolbar** — A runtime toggle switches between Admin and Analyst roles. `UserService` exposes the role via `BehaviorSubject`, so changes propagate reactively to all consumers (e.g. closed-incident access restriction). Default is Admin.

## Constraints

- Angular 19 Standalone only — no NgModules
- `ChangeDetectionStrategy.OnPush` on every component
- RxJS Observables only — no Signals (`signal()`, `computed()`, `effect()`, `toSignal()`)
- No external state libraries
- `async` pipe for all template bindings — no manual subscriptions in components
- Strong typing — no `any`
