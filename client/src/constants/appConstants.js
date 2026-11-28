// Shown in the logo and on the login page (the browser tab title is in index.html)
export const APP_NAME = 'My App';

// The server's roles (server/src/models/user.model.js)
export const ROLES = { admin: 'admin', user: 'user' };
export const ALL_ROLES = Object.values(ROLES);

// Which accounts each role manages (create, change, activate / deactivate, delete), so which roles it may give:
// mirrors MANAGES in server/src/services/user.service.js, which decides. Used to show only the actions that work.
export const MANAGES = { [ROLES.admin]: [ROLES.admin, ROLES.user] };
export const canManage = (actorRole, targetRole) => (MANAGES[actorRole] ?? []).includes(targetRole);

// How each server role is shown to people
export const ROLE_LABELS = { [ROLES.admin]: 'Admin', [ROLES.user]: 'User' };
