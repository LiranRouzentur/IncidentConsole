import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User, UserRole } from '../models/user.model';

/**
 * Manages the current user identity and role.
 * Role changes propagate reactively to all subscribers (e.g. closed-incident access).
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly role$ = new BehaviorSubject<UserRole>('admin');

  /** Emits the current user object whenever the role changes. */
  readonly currentUser$: Observable<User> = this.role$.pipe(
    map(role => ({ id: 'user-1', role }))
  );

  /**
   * Updates the active user role.
   * @param role - The new role ('admin' or 'analyst').
   */
  setRole(role: UserRole): void {
    this.role$.next(role);
  }
}
