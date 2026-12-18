import type { AdminRole } from '../db/schema';

/**
 * Role based access control. Add a "BRANCH_MANAGER" etc. role here later –
 * routes only ever ask for a permission, never for a role.
 */
export const PERMISSIONS = {
  'dashboard.view': ['SUPER_ADMIN', 'ADMIN', 'STAFF'],
  'enquiry.view': ['SUPER_ADMIN', 'ADMIN', 'STAFF'],
  'enquiry.note': ['SUPER_ADMIN', 'ADMIN', 'STAFF'],
  'enquiry.review': ['SUPER_ADMIN', 'ADMIN', 'STAFF'], // start review, request info, contact customer
  'enquiry.approve': ['SUPER_ADMIN', 'ADMIN'], // approve, reject, complete
  'enquiry.processing': ['SUPER_ADMIN', 'ADMIN'], // loan processing status (separate from approval)
  'rates.manage': ['SUPER_ADMIN', 'ADMIN'],
  'settings.manage': ['SUPER_ADMIN', 'ADMIN'],
  'branch.view': ['SUPER_ADMIN', 'ADMIN', 'STAFF'],
  'branch.manage': ['SUPER_ADMIN', 'ADMIN'],
  'customer.view': ['SUPER_ADMIN', 'ADMIN', 'STAFF'],
  'customer.manage': ['SUPER_ADMIN', 'ADMIN'],
  'content.manage': ['SUPER_ADMIN', 'ADMIN'],
  'audit.view': ['SUPER_ADMIN', 'ADMIN'],
  'users.manage': ['SUPER_ADMIN'],
} as const satisfies Record<string, readonly AdminRole[]>;

export type Permission = keyof typeof PERMISSIONS;
export const can = (role: AdminRole, p: Permission) => (PERMISSIONS[p] as readonly AdminRole[]).includes(role);
export const permissionsFor = (role: AdminRole) => (Object.keys(PERMISSIONS) as Permission[]).filter((p) => can(role, p));
