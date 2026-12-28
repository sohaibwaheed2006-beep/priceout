// The three roles, from the lowest to the highest (the same list as server/src/utils/roles.js).
export const ROLES = ['user', 'manager', 'admin'];

// How the roles are written on the website
export const ROLE_LABEL = { user: 'User', manager: 'Manager', admin: 'Admin' };

/** Is this role high enough? hasRole('admin', 'manager') -> true, hasRole('user', 'manager') -> false */
export function hasRole(role, neededRole) {
  return ROLES.indexOf(role) >= ROLES.indexOf(neededRole);
}
