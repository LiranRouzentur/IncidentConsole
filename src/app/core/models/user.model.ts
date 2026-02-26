/** All valid user roles. */
export const USER_ROLES = ['admin', 'analyst'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Represents the current application user. Role determines access (e.g. closed incidents). */
export interface User {
  id: string;
  role: UserRole;
}
