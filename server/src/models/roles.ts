/**
 * Role-Based Access Control (RBAC) constants and account capabilities.
 *
 * IMPORTANT:
 * - Candidate and Referrer are CAPABILITIES on a single common user account,
 *   NOT separate login accounts.
 * - Administrative roles MUST only be assigned by authorized administrators.
 * - Permissions MUST be enforced on backend routes/middleware.
 */
export const USER_ROLES = {
  SUPER_ADMIN: 'super_admin',
  RECRUITMENT_ADMIN: 'recruitment_admin',
  HR_ADMIN: 'hr_admin',
  REWARD_ADMIN: 'reward_admin',
  CANDIDATE: 'candidate',
  REFERRER: 'referrer',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ALL_USER_ROLES: UserRole[] = Object.values(USER_ROLES);

export const ADMIN_ROLES: UserRole[] = [
  USER_ROLES.SUPER_ADMIN,
  USER_ROLES.RECRUITMENT_ADMIN,
  USER_ROLES.HR_ADMIN,
  USER_ROLES.REWARD_ADMIN,
];

export const USER_CAPABILITIES = {
  CANDIDATE: 'candidate',
  REFERRER: 'referrer',
} as const;

export type UserCapability = (typeof USER_CAPABILITIES)[keyof typeof USER_CAPABILITIES];

export const ALL_USER_CAPABILITIES: UserCapability[] = Object.values(USER_CAPABILITIES);
