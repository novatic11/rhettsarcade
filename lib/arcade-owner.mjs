import {isAdmin} from './admin-auth.mjs';

/** The arcade profile that belongs to Rhett. Signed in as this username, the owner-only parts of the arcade open without passwords. */
export const OWNER_USERNAME = 'novatic11';

export function isArcadeOwner(request, env) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  const owners = (env.REQUEST_ADMIN_EMAILS || '').split(',').map(value => value.trim().toLowerCase());
  return Boolean(id && email && owners.includes(email.toLowerCase()));
}

/** The owner by any route: the hosting sign-in, the Admin password, or the novatic11 profile's owner key. */
export async function isOwner(request, env) {
  return isArcadeOwner(request, env) || await isAdmin(request, env);
}
