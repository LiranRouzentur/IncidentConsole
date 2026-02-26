import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { UserService } from '../../../../core/services/user.service';
import { USER_ROLES, UserRole } from '../../../../core/models/user.model';

/**
 * Toolbar component — lets the reviewer switch between Admin and Analyst roles at runtime.
 * Role changes propagate reactively through UserService to all consumers.
 */
@Component({
  selector: 'app-role-toggle',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './role-toggle.component.html',
  styleUrl: './role-toggle.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleToggleComponent {
  readonly roles = USER_ROLES;
  /** The currently active role, used to highlight the selected button. */
  readonly role$: Observable<UserRole>;

  constructor(private readonly userService: UserService) {
    this.role$ = this.userService.currentUser$.pipe(map(u => u.role));
  }

  /**
   * Sets the active user role.
   * @param role - The role to switch to ('admin' or 'analyst').
   */
  setRole(role: UserRole): void {
    this.userService.setRole(role);
  }
}
