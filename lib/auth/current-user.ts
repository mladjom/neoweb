import { getUserById } from '@/lib/db/users';
import { getAuthSession } from './session';

export async function getCurrentUser() {
  const session = await getAuthSession();

  if (!session) {
    return null;
  }

  return getUserById(session.user_id);
}


export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Authentication required');
  }

  return user;
}