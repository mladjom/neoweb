'use server';

import { destroyAuthSession } from '@/lib/auth/session';

export async function logoutAction() {
  await destroyAuthSession();
}