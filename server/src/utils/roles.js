// The three roles, from the lowest to the highest.
// A higher role can do everything the lower roles can do, plus more:
//   user    - searches, checks prices and sees their own history
//   manager - also sees the statistics and hides wrong products
//   admin   - also sees all users, changes their roles and deletes accounts
export const ROLES = ['user', 'manager', 'admin'];

/** Is this role high enough? hasRole('admin', 'manager') -> true, hasRole('user', 'manager') -> false */
export function hasRole(role, neededRole) {
  return ROLES.indexOf(role) >= ROLES.indexOf(neededRole);
}
