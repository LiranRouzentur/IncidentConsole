import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { combineLatest, Observable, of } from 'rxjs';
import { catchError, map, shareReplay, startWith, switchMap, tap } from 'rxjs/operators';
import { MockApiService } from '../../../core/services/mock-api.service';
import { UserService } from '../../../core/services/user.service';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { DetailViewModel } from '../models/console-view-model';

/**
 * Facade service for the incident detail page.
 *
 * Fetches a single incident by ID, enforces access rules, and handles redirects.
 * Provided at the component level — created/destroyed with IncidentDetailComponent.
 */
@Injectable()
export class DetailFacadeService {
  constructor(
    private readonly api: MockApiService,
    private readonly userService: UserService,
    private readonly router: Router,
    private readonly logService: ActivityLogService,
  ) {}

  /**
   * Builds the detail view model stream for a given incident ID.
   *
   * Handles three cases via tap side effects:
   * - Incident not found → redirects to /console.
   * - Closed incident + non-admin role → redirects to /console.
   * - Valid incident → emits it in the view model.
   *
   * @param id$ - Observable of the route param incident ID.
   * @returns Observable<DetailViewModel> with loading, incident, and error states.
   */
  getIncidentVm(id$: Observable<string>): Observable<DetailViewModel> {
    return id$.pipe(
      switchMap(id => {
        const reqId = this.logService.generateRequestId();
        const startTime = Date.now();
        this.logService.log('Route', `Details page → ${id}`, 'info');

        return combineLatest([
          this.api.getIncidentById(id),
          this.userService.currentUser$,
        ]).pipe(
          tap(([incident, user]) => {
            const elapsed = Date.now() - startTime;
            if (!incident) {
              this.logService.log('Access', `Incident ${id} not found → redirect /console`, 'warning');
              this.router.navigate(['/console'], { replaceUrl: true });
            } else if (incident.status === 'closed' && user.role !== 'admin') {
              this.logService.log('Access', `Closed incident ${id} restricted (${user.role}) → redirect`, 'warning');
              this.router.navigate(['/console'], { replaceUrl: true });
            } else {
              this.logService.log('Data', `Detail ${reqId} OK — ${id} (${incident.status}), ${elapsed}ms`, 'success');
            }
          }),
          map(([incident, user]) => {
            if (!incident || (incident.status === 'closed' && user.role !== 'admin')) {
              return { loading: false, incident: null, error: null };
            }
            return { loading: false, incident, error: null };
          }),
          catchError((err: Error) => {
            const elapsed = Date.now() - startTime;
            this.logService.log('Data', `Detail ${reqId} FAIL — ${err.message}, ${elapsed}ms`, 'error');
            return of<DetailViewModel>({ loading: false, incident: null, error: err.message });
          }),
          startWith<DetailViewModel>({ loading: true, incident: null, error: null }),
        );
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
  }
}
