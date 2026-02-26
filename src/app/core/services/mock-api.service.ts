import { Injectable } from '@angular/core';
import { Observable, of, throwError, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Incident, IncidentQueryParams, SEVERITIES, STATUSES } from '../models/incident.model';
import mockData from '../data/mock-incidents.json';

const INCIDENT_TITLES: string[] = mockData.incidentTitles;

/**
 * Generates the initial set of 20 mock incidents with distributed severities and statuses.
 * @returns Array of incidents with staggered creation dates.
 */
function generateMockIncidents(): Incident[] {
  const now = Date.now();
  return INCIDENT_TITLES.slice(0, 20).map((title, index) => ({
    id: `INC-${String(index + 1).padStart(3, '0')}`,
    title,
    severity: SEVERITIES[index % SEVERITIES.length],
    status: STATUSES[index % STATUSES.length],
    createdAt: new Date(now - (index * 3_600_000) - Math.random() * 86_400_000),
  }));
}

/** Returns a random delay between 300–1200ms to simulate network latency. */
function randomDelay(): number {
  return 300 + Math.random() * 900;
}

/**
 * Simulates a backend API with Observable-based responses.
 * - Adds random network delay (300–1200ms).
 * - Fails ~15% of requests (except the first one).
 * - Evolves the world state on each successful call (adds/updates incidents).
 */
@Injectable({ providedIn: 'root' })
export class MockApiService {
  private incidents: Incident[] = generateMockIncidents();
  private nextId = 21;
  private isFirstCall = true;

  /**
   * Fetches incidents filtered, searched, and sorted by the given params.
   * @param params - Query parameters (search, severity, status, sort direction).
   * @returns Observable that emits a filtered incident array or errors.
   */
  getIncidents(params: IncidentQueryParams): Observable<Incident[]> {
    return timer(randomDelay()).pipe(
      switchMap(() => {
        if (this.isFirstCall) {
          this.isFirstCall = false;
        } else if (Math.random() < 0.15) {
          return throwError(() => new Error('Server error: request failed'));
        }

        this.evolveWorld();

        let results = [...this.incidents];

        if (params.searchTerm) {
          const term = params.searchTerm.toLowerCase();
          results = results.filter(i => i.title.toLowerCase().includes(term));
        }

        if (params.severity) {
          results = results.filter(i => i.severity === params.severity);
        }

        if (params.status) {
          results = results.filter(i => i.status === params.status);
        }

        results.sort((a, b) => {
          const diff = a.createdAt.getTime() - b.createdAt.getTime();
          return params.sortDirection === 'asc' ? diff : -diff;
        });

        return of(results);
      })
    );
  }

  /**
   * Mutates the in-memory incident list to simulate a live system.
   * ~15% chance to add 1–2 new incidents, ~15% chance to advance 1–2 statuses.
   */
  private evolveWorld(): void {
    const addRoll = Math.random();
    const toAdd = addRoll <= 0.85 ? 0 : addRoll <= 0.97 ? 1 : 2;
    for (let i = 0; i < toAdd; i++) {
      this.incidents.push({
        id: `INC-${String(this.nextId++).padStart(3, '0')}`,
        title: INCIDENT_TITLES[Math.floor(Math.random() * INCIDENT_TITLES.length)],
        severity: SEVERITIES[Math.floor(Math.random() * SEVERITIES.length)],
        status: 'open',
        createdAt: new Date(),
      });
    }

    const updateRoll = Math.random();
    const toUpdate = updateRoll <= 0.85 ? 0 : updateRoll <= 0.97 ? 1 : 2;
    if (toUpdate > 0) {
      const nonClosed = this.incidents.filter(i => i.status !== 'closed');
      for (let i = 0; i < toUpdate && nonClosed.length > 0; i++) {
        const idx = Math.floor(Math.random() * nonClosed.length);
        const incident = nonClosed[idx];
        if (incident.status === 'open') {
          incident.status = Math.random() < 0.8 ? 'investigating' : 'closed';
        } else {
          incident.status = 'closed';
        }
        nonClosed.splice(idx, 1);
      }
    }
  }

  /**
   * Fetches a single incident by ID.
   * @param id - The incident ID (e.g. 'INC-001').
   * @returns Observable emitting the incident or null if not found.
   */
  getIncidentById(id: string): Observable<Incident | null> {
    return timer(randomDelay()).pipe(
      switchMap(() => {
        if (Math.random() < 0.15) {
          return throwError(() => new Error('Server error: request failed'));
        }
        return of(this.incidents.find(i => i.id === id) ?? null);
      })
    );
  }
}
